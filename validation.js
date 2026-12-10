const CATEGORIES = ["drinks", "bakes", "snacks"];
const MAX_NAME_LENGTH = 80;
const MAX_PRICE_INR = 10000;

// Checks the request body before anything is written to the database.
// Returns { errors } if the input is invalid, or { value } with clean data if it is valid.
function validateItem(body) {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { errors: { body: "Request body must be a JSON object" } };
  }

  const errors = {};
  const name = typeof body.name === "string" ? body.name.trim() : "";

  if (name === "") {
    errors.name = "Name is required";
  } else if (name.length > MAX_NAME_LENGTH) {
    errors.name = `Name must be ${MAX_NAME_LENGTH} characters or fewer`;
  }

  if (!CATEGORIES.includes(body.category)) {
    errors.category = `Category must be one of: ${CATEGORIES.join(", ")}`;
  }

  if (!Number.isInteger(body.price_inr) || body.price_inr < 0 || body.price_inr > MAX_PRICE_INR) {
    errors.price_inr = `Price must be a whole number of rupees from 0 to ${MAX_PRICE_INR}`;
  }

  let available = true;
  if (body.available !== undefined) {
    if (typeof body.available !== "boolean") {
      errors.available = "available must be true or false";
    } else {
      available = body.available;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  return {
    value: {
      name,
      category: body.category,
      price_inr: body.price_inr,
      available: available ? 1 : 0,
    },
  };
}

module.exports = { validateItem, CATEGORIES };
