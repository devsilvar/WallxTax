import Input from '@/components/ui/Input.tsx';
import type { ProductType } from '@/types/index.ts';

interface ProductPricingTabProps {
  price: string;
  onPriceChange: (val: string) => void;
  compareAtPrice: string;
  onCompareAtPriceChange: (val: string) => void;
  productType: ProductType;
  onSelectPhysical: () => void;
  onSelectService: () => void;
  trackInventory: boolean;
  onTrackInventoryChange: (checked: boolean) => void;
  stockQuantity: string;
  onStockQuantityChange: (val: string) => void;
}

export default function ProductPricingTab({
  price,
  onPriceChange,
  compareAtPrice,
  onCompareAtPriceChange,
  productType,
  onSelectPhysical,
  onSelectService,
  trackInventory,
  onTrackInventoryChange,
  stockQuantity,
  onStockQuantityChange,
}: ProductPricingTabProps) {
  // Live discount preview derived from the two prices (same maths as the public site)
  const priceTrimmed = price.trim();
  const compareTrimmed = compareAtPrice.trim();
  const priceNum = Number(priceTrimmed);
  const compareNum = Number(compareTrimmed);
  const hasValidPrice = priceTrimmed !== '' && Number.isFinite(priceNum) && priceNum > 0;
  const hasOldPriceInput = compareTrimmed !== '';
  const hasValidOldPrice = hasOldPriceInput && Number.isFinite(compareNum) && compareNum > 0;
  const oldPriceInvalid = hasOldPriceInput && !hasValidOldPrice;
  const discountPct =
    hasValidOldPrice && hasValidPrice && compareNum > priceNum
      ? Math.round(((compareNum - priceNum) / compareNum) * 100)
      : null;
  const savings = discountPct !== null ? compareNum - priceNum : null;
  const oldPriceTooLow = hasValidOldPrice && hasValidPrice && compareNum <= priceNum;

  return (
    <div className='space-y-4'>
      <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
        <div>
          <label className='block text-sm font-medium text-gray-700 mb-1'>
            Price (₦) <span className='text-red-500'>*</span>
          </label>
          <Input
            type='number'
            min='1'
            step='any'
            placeholder='e.g. 25000'
            value={price}
            onKeyDown={(e) => {
              if (['e', 'E', '+', '-'].includes(e.key)) e.preventDefault();
            }}
            onChange={(e) => onPriceChange(e.target.value)}
            required
          />
          <p className='text-xs text-gray-400 mt-1'>
            What your buyer will pay.
          </p>
        </div>

        <div>
          <label className='block text-sm font-medium text-gray-700 mb-1'>
            Old Price (₦) <span className='text-gray-400 font-normal'>— optional</span>
          </label>
          <Input
            type='number'
            min='1'
            step='any'
            placeholder='e.g. 35000'
            value={compareAtPrice}
            onKeyDown={(e) => {
              if (['e', 'E', '+', '-'].includes(e.key)) e.preventDefault();
            }}
            onChange={(e) => onCompareAtPriceChange(e.target.value)}
          />
          <p className='text-xs text-gray-400 mt-1'>
            What it used to cost. We'll cross it out so buyers see a discount.
          </p>
          {discountPct !== null && savings !== null && (
            <div className='mt-2 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800'>
              <span className='font-semibold'>Buyers will see: {discountPct}% OFF</span>
              <span className='text-emerald-700'>· They save ₦{savings.toLocaleString()}</span>
              <span className='ml-auto text-gray-400 line-through'>₦{compareNum.toLocaleString()}</span>
            </div>
          )}
          {oldPriceInvalid && (
            <p className='text-xs text-red-600 mt-1'>
              Old price must be a valid number greater than 0, or left blank.
            </p>
          )}
          {oldPriceTooLow && (
            <p className='text-xs text-amber-600 mt-1'>
              Old price must be higher than your price — otherwise no discount shows.
            </p>
          )}
        </div>
      </div>

      <div>
        <label className='block text-sm font-medium text-gray-700 mb-1'>
          Product Offering Type
        </label>
        <div className='flex gap-4'>
          <label className='flex items-center gap-2 text-sm text-gray-700 cursor-pointer'>
            <input
              type='radio'
              name='productType'
              value='physical'
              checked={productType === 'physical'}
              onChange={onSelectPhysical}
              className='text-purple-600 focus:ring-purple-500'
            />
            <span>Physical Good (Requires Stock)</span>
          </label>
          <label className='flex items-center gap-2 text-sm text-gray-700 cursor-pointer'>
            <input
              type='radio'
              name='productType'
              value='service'
              checked={productType === 'service'}
              onChange={onSelectService}
              className='text-purple-600 focus:ring-purple-500'
            />
            <span>Service / Digital</span>
          </label>
        </div>
      </div>

      {productType === 'physical' && (
        <div className='p-4 bg-gray-50 border border-gray-200 rounded-lg space-y-3'>
          <div className='flex items-center justify-between'>
            <div>
              <p className='text-sm font-medium text-gray-900'>
                Track Inventory Quantity
              </p>
              <p className='text-xs text-gray-500'>
                Prevent sales if stock runs out
              </p>
            </div>
            <input
              type='checkbox'
              checked={trackInventory}
              onChange={(e) => onTrackInventoryChange(e.target.checked)}
              className='w-4 h-4 text-purple-600 rounded focus:ring-purple-500'
            />
          </div>

          {trackInventory && (
            <div>
              <label className='block text-xs font-medium text-gray-700 mb-1'>
                Available Stock Quantity{' '}
                <span className='text-red-500'>*</span>
              </label>
              <Input
                type='number'
                placeholder='e.g. 10'
                value={stockQuantity}
                onKeyDown={(e) => {
                  if (['e', 'E', '+', '-', '.'].includes(e.key)) e.preventDefault();
                }}
                onChange={(e) => onStockQuantityChange(e.target.value)}
                min='0'
                step='1'
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
