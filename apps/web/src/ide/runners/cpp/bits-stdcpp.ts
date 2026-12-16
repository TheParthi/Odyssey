/**
 * Odyssey's own `bits/stdc++.h`.
 *
 * `bits/stdc++.h` is a GCC (libstdc++) convenience header, not part of the C++ standard, and
 * libc++ — the standard library that ships with the in-browser Clang Odyssey uses — does not have
 * one. Many learners arrive from competitive-programming sites where `#include <bits/stdc++.h>` is
 * the first line of every solution, so Odyssey provides this header itself and puts it on the
 * include path. It was written for Odyssey; it is not GCC's file and does not copy it.
 *
 * Every header listed here was checked one by one against this toolchain (Clang 22 / libc++,
 * wasm32-wasip1, `-std=c++20 -fno-exceptions -Werror`, 2026-12-08). Left out on purpose:
 *   - <csetjmp>, <csignal>: do not compile for WASI (no setjmp/longjmp, no signals).
 *   - <ccomplex>, <cstdalign>, <cstdbool>, <ctgmath>, <codecvt>, <strstream>: deprecated or removed
 *     in C++20; including them would only produce warnings.
 *   - C++23-only headers (<expected>, <flat_map>, <flat_set>, <mdspan>, <print>): empty under C++20.
 *   - <execution>, <thread>, <mutex>, <future> and the other threading headers compile, but there
 *     are no threads in this sandbox, so they are not pulled in for everyone; include them by name.
 */
export const BITS_STDCPP_H = `// Odyssey's bits/stdc++.h — written for learners used to GCC. Not part of standard C++.
#ifndef ODYSSEY_BITS_STDCPP_H
#define ODYSSEY_BITS_STDCPP_H

// C library, C++ spelling
#include <cassert>
#include <cctype>
#include <cerrno>
#include <cfenv>
#include <cfloat>
#include <cinttypes>
#include <climits>
#include <clocale>
#include <cmath>
#include <cstdarg>
#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <ctime>
#include <cuchar>
#include <cwchar>
#include <cwctype>

// C++ library
#include <algorithm>
#include <any>
#include <array>
#include <bit>
#include <bitset>
#include <charconv>
#include <chrono>
#include <compare>
#include <complex>
#include <concepts>
#include <deque>
#include <exception>
#include <forward_list>
#include <fstream>
#include <functional>
#include <initializer_list>
#include <iomanip>
#include <ios>
#include <iosfwd>
#include <iostream>
#include <istream>
#include <iterator>
#include <limits>
#include <list>
#include <locale>
#include <map>
#include <memory>
#include <memory_resource>
#include <new>
#include <numbers>
#include <numeric>
#include <optional>
#include <ostream>
#include <queue>
#include <random>
#include <ranges>
#include <ratio>
#include <regex>
#include <scoped_allocator>
#include <set>
#include <source_location>
#include <span>
#include <sstream>
#include <stack>
#include <stdexcept>
#include <streambuf>
#include <string>
#include <string_view>
#include <system_error>
#include <tuple>
#include <type_traits>
#include <typeindex>
#include <typeinfo>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <valarray>
#include <variant>
#include <vector>
#include <version>

#endif
`;
