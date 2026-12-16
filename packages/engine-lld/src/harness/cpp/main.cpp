// Odyssey's hidden scenario harness: reads the script (JSON) from standard input, calls your
// simulate(), and prints each output line marked, so your own printing never mixes with what is judged.
#include <iostream>
#include <iterator>
#include <string>
#include <vector>

#include "odyssey.hpp"

int main() {
  std::string text((std::istreambuf_iterator<char>(std::cin)), std::istreambuf_iterator<char>());
  odyssey::Value script = odyssey::Parser(text).parse();
  if (script.kind != odyssey::Value::List) odyssey::refuse("The script must be a JSON array");
  std::vector<odyssey::Op> ops;
  for (const odyssey::Value& v : script.items) ops.emplace_back(v);
  std::vector<std::string> out = simulate(ops);
  std::string b;
  for (const std::string& line : out) b += "@@odyssey:out " + odyssey::quote(line) + "\n";
  b += "@@odyssey:end\n";
  std::fputs(b.c_str(), stdout);
  std::fflush(stdout);
  return 0;
}
