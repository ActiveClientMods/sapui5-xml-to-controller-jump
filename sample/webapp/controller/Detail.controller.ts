import Controller from "sap/ui/core/mvc/Controller";
import MessageToast from "sap/m/MessageToast";
import type Event from "sap/ui/base/Event";

/**
 * Demonstrates resolution into a TypeScript controller (ES class + shorthand
 * methods with modifiers and return types).
 *
 * @namespace ui5.jump.sample.controller
 */
export default class Detail extends Controller {
	public onSave(oEvent: Event): void {
		MessageToast.show("Saved: " + oEvent.getSource().getId());
	}

	public onCancel(): void {
		this.getView()?.setBusy(false);
	}
}
