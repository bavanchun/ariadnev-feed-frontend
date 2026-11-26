/** Offers text to the browser as a file download. */
export function downloadFile(
	name: string,
	text: string,
	type = "application/json",
) {
	const url = URL.createObjectURL(new Blob([text], { type }));
	const link = document.createElement("a");
	link.href = url;
	link.download = name;
	document.body.append(link);
	link.click();
	link.remove();
	URL.revokeObjectURL(url);
}
