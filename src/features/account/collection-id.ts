const collectionId = /^[A-Za-z0-9_-]{1,64}$/;

/** Whether an address segment can be a collection's id: letters, digits, `-` and `_`, up to 64. */
export function isCollectionId(value: string): boolean {
	return collectionId.test(value);
}
