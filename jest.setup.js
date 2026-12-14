jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);

jest.mock("expo-file-system", () => ({
  Paths: { document: "file:///mock-documents/" },
  Directory: class {
    uri = "file:///mock-documents/receipts/";
    exists = true;
    create() {}
  },
  File: class {
    uri;
    extension = ".jpg";
    exists = false;
    constructor(...parts) {
      this.uri = parts
        .map((p) => (typeof p === "string" ? p : (p && p.uri) || ""))
        .join("/");
    }
    async copy() {}
    delete() {}
  },
}));
