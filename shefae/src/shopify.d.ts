import type { DetailedHTMLProps, HTMLAttributes } from 'react'
import type { ShopifyCheckout } from '@shopify/checkout-kit'

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'shopify-checkout': DetailedHTMLProps<HTMLAttributes<ShopifyCheckout>, ShopifyCheckout> & { target?: string; telemetry?: string; 'log-level'?: string }
    }
  }
}
