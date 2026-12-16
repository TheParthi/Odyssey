// Planted bug: solving for time in system divides the arrival rate by the count (lambda / L instead of L / lambda).
// sd-002 Little's Law: L = lambda x W; given two of the three, solve the third.
#include <cmath>
#include <optional>

#include "odyssey.hpp"

using odyssey::Value;

static std::optional<double> given(const Value& in, const std::string& key) {
  const Value* v = in.get(key);
  if (v == nullptr) return std::nullopt;
  return odyssey::num(*v);
}

static Value result(double l, double lambda, double w, const std::string& solvedFor) {
  return odyssey::obj({{"inFlight", odyssey::num_value(l)}, {"arrivalsPerSecond", odyssey::num_value(lambda)}, {"secondsInSystem", odyssey::num_value(w)}, {"solvedFor", odyssey::text(solvedFor)}});
}

Value solve(const Value& input) {
  std::optional<double> l = given(input, "inFlight");
  std::optional<double> lambda = given(input, "arrivalsPerSecond");
  std::optional<double> w = given(input, "secondsInSystem");
  int count = l.has_value() + lambda.has_value() + w.has_value();
  if (count != 2) odyssey::refuse("Give exactly two of inFlight, arrivalsPerSecond and secondsInSystem");
  for (const auto& v : {l, lambda, w})
    if (v.has_value() && (!(*v >= 0) || std::isinf(*v))) odyssey::refuse("Values must be finite and not negative");
  if (!l) return result(*lambda * *w, *lambda, *w, "inFlight");
  if (!w) {
    if (*lambda == 0) odyssey::refuse("With no arrivals the time in system is undefined");
    return result(*l, *lambda, *lambda / *l, "secondsInSystem");
  }
  if (*w == 0) odyssey::refuse("With zero time in system the arrival rate is undefined");
  return result(*l, *l / *w, *w, "arrivalsPerSecond");
}
