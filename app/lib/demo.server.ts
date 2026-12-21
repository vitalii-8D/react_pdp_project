// Demo pages exist to show components off during development; they are not part of the product.
export function assertDemoEnabled() {
  if (process.env.NODE_ENV === 'production') {
    throw new Response('Not Found', { status: 404 });
  }
}
