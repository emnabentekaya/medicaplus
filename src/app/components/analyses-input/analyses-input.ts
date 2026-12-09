import { Component, forwardRef, input, signal } from '@angular/core';
import { AbstractControl, ControlValueAccessor, NG_VALUE_ACCESSOR, ValidationErrors } from '@angular/forms';

export const ANALYSE_MAX_LENGTH = 80;
export const ANALYSES_MAX = 50;

/** Validator: at least one analysis in the list. */
export function auMoinsUneAnalyse(control: AbstractControl<string[] | null>): ValidationErrors | null {
  return control.value?.length ? null : { required: true };
}

/**
 * List of offered analyses, edited one item at a time: type a name, press
 * "+" (or Enter) to add it, "×" to remove it. Works with formControlName,
 * value is a string[].
 */
@Component({
  selector: 'app-analyses-input',
  templateUrl: './analyses-input.html',
  styleUrl: './analyses-input.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AnalysesInput), multi: true }],
})
export class AnalysesInput implements ControlValueAccessor {
  readonly inputId = input('analyses-input');
  readonly placeholder = input('Ex. : Numération formule sanguine');

  protected readonly items = signal<string[]>([]);
  protected readonly draft = signal('');
  protected readonly message = signal('');
  protected readonly disabled = signal(false);
  protected readonly maxLength = ANALYSE_MAX_LENGTH;

  private onChange: (value: string[]) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string[] | null): void { this.items.set(Array.isArray(value) ? [...value] : []); }
  registerOnChange(fn: (value: string[]) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(disabled: boolean): void { this.disabled.set(disabled); }

  protected add(): void {
    const value = this.draft().trim().replace(/\s+/g, ' ');
    this.message.set('');
    if (!value) return;
    if (this.items().some((item) => item.localeCompare(value, 'fr', { sensitivity: 'base' }) === 0)) {
      this.message.set(`« ${value} » est déjà dans la liste.`);
      return;
    }
    if (this.items().length >= ANALYSES_MAX) {
      this.message.set(`${ANALYSES_MAX} analyses maximum.`);
      return;
    }
    this.update([...this.items(), value]);
    this.draft.set('');
  }

  protected remove(index: number): void {
    this.message.set('');
    this.update(this.items().filter((_, i) => i !== index));
  }

  protected onKeydown(event: KeyboardEvent): void {
    // Enter adds the item instead of submitting the whole form.
    if (event.key === 'Enter') {
      event.preventDefault();
      this.add();
    }
  }

  protected blur(): void { this.onTouched(); }

  private update(items: string[]): void {
    this.items.set(items);
    this.onChange(items);
    this.onTouched();
  }
}
