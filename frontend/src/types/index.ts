export interface Money {
    amount: number,
    currency: string
}

export interface PagedResult<T> {
    items: T[],
    totalCount: number,
    page: number,
    pageSize: number,
    totalPages: number,
    hasPreviousPage: boolean,
    hasNextPage: boolean
}

export enum AmenityCategory
{
    General = 1,
    Room = 2,
    FoodAndDrink = 3,
    Wellness = 4,
    Accessibility = 5,
    Business = 6,
    Family = 7,
    Outdoor = 8
}

export enum AmenityScope
{
    Hotel = 1,
    Room = 2,
    Both = 3
}