import type { CategoryEntity } from '../lib/types';
import { Badge } from './Badge';

export function CategoryList({ categories }: { categories?: CategoryEntity[] | null }) {
  if (!categories || categories.length === 0) {
    return null;
  }

  return (
    <div className="mb-6 flex flex-wrap gap-2">
      {categories.map((category) => (
        <Badge key={category.id} tone="plain" className="px-3">
          {category.name}
        </Badge>
      ))}
    </div>
  );
}
