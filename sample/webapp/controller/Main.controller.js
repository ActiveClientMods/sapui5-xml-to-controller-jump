sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/m/MessageToast"
], function (Controller, MessageToast) {
	"use strict";

	return Controller.extend("ui5.jump.sample.controller.Main", {
		onInit: function () {
			// Called by the framework when the view is instantiated.
		},

		onSayHello: function () {
			MessageToast.show("Hello from the controller!");
		},

		onOpenDialog: function (oEvent) {
			this._loadDialog(oEvent.getSource());
		},

		onSearch: function (oEvent) {
			const sQuery = oEvent.getParameter("query");
			MessageToast.show("Searching for: " + sQuery);
		},

		_loadDialog: function (oOpener) {
			// Internal helper — not referenced from the view.
			return oOpener;
		}
	});
});
