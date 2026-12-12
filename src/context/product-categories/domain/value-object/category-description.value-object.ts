import { VALIDATION_DEFAULTS } from "@/shared";

import { CategoryDescriptionTooLongException, CategoryDescriptionTooShortException } from "../exceptions/product-category.exception";

export class CategoryDescription {
    public static readonly MIN_LENGTH = VALIDATION_DEFAULTS.PRODUCTS_CATEGORY.MIN_LENGTH_DESCRIPTION;
    public static readonly MAX_LENGTH = VALIDATION_DEFAULTS.PRODUCTS_CATEGORY.MAX_LENGTH_DESCRIPTION;

    private constructor(
        public readonly value: string,
    ) { }

    public static create(raw: string): CategoryDescription {
        const value = raw.trim();

        if (value.length < CategoryDescription.MIN_LENGTH) {
            throw new CategoryDescriptionTooShortException(CategoryDescription.MIN_LENGTH);
        }

        if (value.length > CategoryDescription.MAX_LENGTH) {
            throw new CategoryDescriptionTooLongException(CategoryDescription.MAX_LENGTH);
        }

        return new CategoryDescription(value);
    }
}
