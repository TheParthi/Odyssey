// Planted bug: the leeway is applied the wrong way round for exp (now >= exp - leeway).
// sd-023 JWT time claims: exp, nbf and iat checked against now with a symmetric leeway.
#include <string>

#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  double skew = odyssey::num(odyssey::at(input, "leewaySeconds"));
  if (!(skew >= 0)) odyssey::refuse("leewaySeconds must not be negative");
  for (const char* name : {"now", "exp", "nbf", "iat"}) {
    const Value* v = input.get(name);
    if (v != nullptr && !odyssey::isWhole(*v)) odyssey::refuse(std::string(name) + " must be a whole number of seconds");
  }
  double now = odyssey::num(odyssey::at(input, "now"));
  const Value* exp = input.get("exp");
  const Value* nbf = input.get("nbf");
  const Value* iat = input.get("iat");
  Value problems = odyssey::list();
  if (exp == nullptr) {
    if (odyssey::boolean(odyssey::at(input, "requireExp"))) problems.items.push_back(odyssey::text("missing-exp"));
  } else if (now >= odyssey::num(*exp) - skew) {
    problems.items.push_back(odyssey::text("expired"));
  }
  if (nbf != nullptr && now < odyssey::num(*nbf) - skew) problems.items.push_back(odyssey::text("not-yet-valid"));
  if (iat != nullptr && odyssey::num(*iat) > now + skew) problems.items.push_back(odyssey::text("issued-in-future"));
  bool valid = problems.items.empty();
  return odyssey::obj({{"valid", odyssey::boolean_value(valid)}, {"problems", problems}});
}
