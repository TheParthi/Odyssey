// Odyssey's hidden harness for System Design problems: reads the input (JSON) from the first
// argument when given, else from standard input, calls your solve(), and prints the output marked,
// so your own printing never mixes with what is judged.
#include <cstdio>
#include <iostream>
#include <iterator>
#include <string>

#include "odyssey.hpp"

int main(int argc, char** argv) {
  std::string text;
  if (argc > 1) text = argv[1];
  else text.assign(std::istreambuf_iterator<char>(std::cin), std::istreambuf_iterator<char>());
  odyssey::Value input = odyssey::Parser(text).parse();
  std::string out = "@@odyssey:out " + odyssey::toJson(solve(input)) + "\n@@odyssey:end\n";
  std::fputs(out.c_str(), stdout);
  std::fflush(stdout);
  return 0;
}
