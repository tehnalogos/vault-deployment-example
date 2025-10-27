// Default UP controller permissions (from UP Browser Extension)
export const DEFAULT_UP_CONTROLLER_PERMISSIONS = {
  SUPER_SETDATA: true,    // Required: Set any data on the UP (needed for LSP10 vault registration)
  SETDATA: true,          // Required: Set allowed data keys on the UP
  SIGN: true,             // Sign messages with the UP
  ENCRYPT: true,          // Encrypt data
  DECRYPT: true,          // Decrypt data
  SUPER_CALL: true,       // Make any external calls from the UP
  CALL: true,             // Make allowed external calls
  SUPER_STATICCALL: true, // Make any static calls (read-only)
  STATICCALL: true,       // Make allowed static calls
  SUPER_TRANSFERVALUE: true, // Transfer any amount of LYX
  TRANSFERVALUE: true,    // Transfer allowed amounts of LYX
  DEPLOY: true,           // Required: Deploy contracts (needed to deploy LSP9Vault)
  EXECUTE_RELAY_CALL: true, // Execute relay calls
  EDITPERMISSIONS: true,  // Edit permissions of other controllers
  ADDCONTROLLER: true,    // Add new controllers to the UP
};

// Additional permissions needed for advanced vault features
// These enable setting up Universal Receiver Delegates (URDs) for automated asset handling
export const VAULT_CONTROLLER_PERMISSIONS = {
  // Allows adding URDs to handle incoming LSP7/LSP8 tokens
  // URDs can automatically forward tokens to vaults or execute custom logic
  ADDUNIVERSALRECEIVERDELEGATE: true,

  // Allows modifying existing URDs
  // Useful for updating vault forwarding logic or changing asset handling behavior
  CHANGEUNIVERSALRECEIVERDELEGATE: true,
};
