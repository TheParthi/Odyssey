// Planted bug: equal timestamps are not tie-broken by id, so items sharing a timestamp are skipped by the cursor.
// sd-031 Cursor vs offset pagination: inserts during scrolling shift offset pages but not cursor pages.
#include <algorithm>
#include <map>
#include <optional>
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

using odyssey::Value;

struct Item {
  std::string id;
  double createdAt;
};

// Negative when a sorts before b: newest first, then the larger id first.
static int newestFirst(const Item& a, const Item& b) {
  if (a.createdAt != b.createdAt) return b.createdAt < a.createdAt ? -1 : 1;
  return 0;
}

static std::vector<Item> itemsOf(const Value& raw) {
  std::vector<Item> out;
  for (const Value& v : odyssey::items(raw)) out.push_back({odyssey::str(odyssey::at(v, "id")), odyssey::num(odyssey::at(v, "createdAt"))});
  return out;
}

static Value ids(const std::vector<Item>& xs) {
  Value out = odyssey::list();
  for (const Item& i : xs) out.items.push_back(odyssey::text(i.id));
  return out;
}

Value solve(const Value& input) {
  const Value& size = odyssey::at(input, "pageSize");
  if (!odyssey::isWhole(size) || odyssey::num(size) < 1) odyssey::refuse("pageSize must be ≥ 1");
  size_t pageSize = static_cast<size_t>(odyssey::integer(size));
  std::vector<Item> list = itemsOf(odyssey::at(input, "items"));
  std::set<std::string> unique;
  for (const Item& i : list) unique.insert(i.id);
  if (unique.size() != list.size()) odyssey::refuse("Item ids must be unique");
  const auto& inserts = odyssey::items(odyssey::at(input, "insertBeforePage"));
  Value cursorPages = odyssey::list(), offsetPages = odyssey::list();
  std::vector<std::string> offsetIds;
  std::optional<Item> cursor;
  for (size_t page = 0; page < 1000; page++) {
    for (const Value& ins : inserts)
      if (odyssey::num(odyssey::at(ins, "page")) == static_cast<double>(page)) {
        auto more = itemsOf(odyssey::at(ins, "items"));
        list.insert(list.end(), more.begin(), more.end());
      }
    std::vector<Item> sorted = list;
    std::stable_sort(sorted.begin(), sorted.end(), [](const Item& a, const Item& b) { return newestFirst(a, b) < 0; });
    std::vector<Item> byCursor, byOffset;
    for (const Item& i : sorted)
      if ((!cursor || newestFirst(*cursor, i) < 0) && byCursor.size() < pageSize) byCursor.push_back(i);
    for (size_t k = page * pageSize; k < sorted.size() && k < (page + 1) * pageSize; k++) byOffset.push_back(sorted[k]);
    if (byCursor.empty()) break;
    cursorPages.items.push_back(ids(byCursor));
    offsetPages.items.push_back(ids(byOffset));
    for (const Item& i : byOffset) offsetIds.push_back(i.id);
    cursor = byCursor.back();
    if (byCursor.size() < pageSize) break;
  }
  std::map<std::string, int> seen;
  for (const auto& id : offsetIds) seen[id]++;
  Value dups = odyssey::list();
  for (const auto& [id, n] : seen)
    if (n > 1) dups.items.push_back(odyssey::text(id));
  return odyssey::obj({{"cursorPages", cursorPages}, {"offsetPages", offsetPages}, {"duplicatesWithOffset", dups}});
}
