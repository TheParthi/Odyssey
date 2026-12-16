// Planted bug: an insert exactly at the cursor always moves it right, ignoring the bias.
// sd-091 Transform a cursor through edits: inserts before it push it right, deletes before it pull it left.
#include "odyssey.hpp"

using odyssey::Value;

Value solve(const Value& input) {
  std::string text = odyssey::str(odyssey::at(input, "text"));
  double cursor = odyssey::num(odyssey::at(input, "cursor"));
  const std::string& bias = odyssey::str(odyssey::at(input, "bias"));
  if (cursor < 0 || cursor > static_cast<double>(text.size())) odyssey::refuse("Cursor is outside the document");
  for (const Value& op : odyssey::items(odyssey::at(input, "ops"))) {
    bool del = odyssey::str(odyssey::at(op, "type")) == "delete";
    double pos = odyssey::num(odyssey::at(op, "pos"));
    double len = del ? odyssey::num(odyssey::at(op, "len")) : 0;
    double end = pos + len;
    if (pos < 0 || end > static_cast<double>(text.size()) || (del && len < 0))
      odyssey::refuse("Operation at " + odyssey::toJson(odyssey::at(op, "pos")) + " is outside the document");
    size_t p = static_cast<size_t>(pos);
    if (!del) {
      const std::string& ins = odyssey::str(odyssey::at(op, "text"));
      if (pos < cursor || (pos == cursor)) cursor += static_cast<double>(ins.size());
      text = text.substr(0, p) + ins + text.substr(p);
    } else {
      if (cursor >= end) cursor -= len;
      else if (cursor > pos) cursor = pos;
      text = text.substr(0, p) + text.substr(static_cast<size_t>(end));
    }
  }
  return odyssey::obj({{"text", odyssey::text(text)}, {"cursor", odyssey::num_value(cursor)}});
}
