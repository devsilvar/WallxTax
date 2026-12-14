import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { useDisplayCurrency } from '@/hooks/useDisplayCurrency';
import { formatNaira } from '@/lib/format';
import { useCurrencyStore } from '@/stores/currency.store';

function SampleMoneyWidget() {
  useDisplayCurrency();
  return <span data-testid="money-value">{formatNaira(160_000)}</span>;
}

describe('useDisplayCurrency reactivity', () => {
  beforeEach(() => {
    useCurrencyStore.getState().clear();
  });

  it('re-renders formatted money immediately when rates update while active currency stays USD', () => {
    useCurrencyStore.setState({
      baseCode: 'NGN',
      code: 'USD',
      rates: { USD: 1000 },
      fetchedAt: Date.now(),
    });

    render(<SampleMoneyWidget />);
    expect(screen.getByTestId('money-value')).toHaveTextContent('$160.00');

    act(() => {
      useCurrencyStore.setState({
        rates: { USD: 1600 },
      });
    });

    expect(screen.getByTestId('money-value')).toHaveTextContent('$100.00');
  });
});
