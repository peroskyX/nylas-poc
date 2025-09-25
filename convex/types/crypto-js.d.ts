declare module "crypto-js" {
	namespace CryptoJS {
		const enc: { Hex: any };
		function HmacSHA256(message: string, secret: string): { toString(encoder?: any): string };
	}
	export default CryptoJS;
}
