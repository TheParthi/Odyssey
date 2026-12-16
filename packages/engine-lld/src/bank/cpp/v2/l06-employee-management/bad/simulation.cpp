// Planted bug: a second bonus replaces the first instead of adding to it.
// Employee Management (lld-06): the reference design in C++.
// Employees form a reporting tree; org and payroll services work over one directory.
#include <cmath>
#include <memory>
#include <optional>
#include <string>
#include <vector>

#include "odyssey.hpp"

struct Employee {
  std::string id;
  std::string name;
  std::string dept;
  long long salary;
  std::optional<std::string> managerId;
};

class Directory {
 public:
  void add(const Employee& e) {
    if (find(e.id) != nullptr) odyssey::refuse("Employee " + e.id + " already exists");
    if (e.managerId) get(*e.managerId);
    staff.push_back(std::make_unique<Employee>(e));
  }
  Employee& get(const std::string& id) {
    Employee* e = find(id);
    if (e == nullptr) odyssey::refuse("Unknown employee " + id);
    return *e;
  }
  void remove(const std::string& id) {
    for (auto it = staff.begin(); it != staff.end(); ++it)
      if ((*it)->id == id) { staff.erase(it); return; }
  }
  std::vector<Employee*> directReports(const std::string& id) {
    std::vector<Employee*> out;
    for (auto& e : staff)
      if (e->managerId && *e->managerId == id) out.push_back(e.get());
    return out;
  }
  std::vector<Employee*> inDept(const std::string& dept) {
    std::vector<Employee*> out;
    for (auto& e : staff)
      if (e->dept == dept) out.push_back(e.get());
    return out;
  }

 private:
  std::vector<std::unique_ptr<Employee>> staff;  // in hiring order, like the JS Map
  Employee* find(const std::string& id) {
    for (auto& e : staff)
      if (e->id == id) return e.get();
    return nullptr;
  }
};

std::string join(const std::vector<std::string>& parts, const std::string& sep) {
  std::string out;
  for (size_t i = 0; i < parts.size(); i++) out += (i == 0 ? "" : sep) + parts[i];
  return out;
}

class OrgService {
 public:
  explicit OrgService(Directory& dir) : dir(dir) {}

  std::string chain(const std::string& id) {
    std::vector<std::string> names;
    for (Employee* e = &dir.get(id); e != nullptr; e = up(*e)) names.push_back(e->name);
    return join(names, " \xE2\x86\x92 ");
  }
  std::string reports(const std::string& id) {
    std::vector<std::string> list;
    for (Employee* e : dir.directReports(id)) list.push_back(e->name);
    return dir.get(id).name + " manages: " + (list.empty() ? std::string("nobody") : join(list, ", "));
  }
  std::string move(const std::string& id, const std::string& managerId) {
    Employee& e = dir.get(id);
    Employee& m = dir.get(managerId);
    // Walking up from the new manager must never reach the employee being moved.
    for (Employee* x = &m; x != nullptr; x = up(*x)) {
      if (x->id == id) return "refused: " + e.name + " cannot report to " + m.name + " (would create a cycle)";
    }
    e.managerId = managerId;
    return e.name + " now reports to " + m.name;
  }
  std::string fire(const std::string& id) {
    Employee& e = dir.get(id);
    std::vector<Employee*> reports = dir.directReports(id);
    if (!reports.empty() && !e.managerId) return "refused: " + e.name + " has reports and no manager";
    for (Employee* r : reports) r->managerId = e.managerId;
    std::string name = e.name;
    std::optional<std::string> managerId = e.managerId;
    dir.remove(id);
    return "fired " + name + "; " + std::to_string(reports.size()) + " report" + (reports.size() == 1 ? "" : "s") + " moved" +
           (!managerId ? std::string("") : " to " + dir.get(*managerId).name);
  }

 private:
  Directory& dir;
  Employee* up(const Employee& e) { return e.managerId ? &dir.get(*e.managerId) : nullptr; }
};

// The bonus components paid to one employee this month.
class Compensation {
 public:
  void addBonus(long long amount) { bonuses = {amount}; }
  long long bonusTotal() const {
    long long sum = 0;
    for (long long b : bonuses) sum += b;
    return sum;
  }

 private:
  std::vector<long long> bonuses;
};

class PayrollService {
 public:
  explicit PayrollService(Directory& dir) : dir(dir) {}
  std::string bonus(const std::string& id, double amount) {
    if (amount != std::floor(amount) || amount <= 0) odyssey::refuse("Bonus must be a positive whole number");
    Employee& e = dir.get(id);
    comp[id].addBonus(static_cast<long long>(amount));
    return e.name + " bonus " + std::to_string(static_cast<long long>(amount));
  }
  std::string raise(const std::string& id, double percent) {
    if (percent < -50 || percent > 100) odyssey::refuse("Raise must be between -50% and 100%");
    Employee& e = dir.get(id);
    // floor(x + 0.5) is how JavaScript's Math.round rounds.
    e.salary = static_cast<long long>(std::floor((static_cast<double>(e.salary) * (100 + percent)) / 100 + 0.5));
    return e.name + " salary " + std::to_string(e.salary);
  }
  std::string payroll(const std::string& dept) {
    long long sum = 0;
    for (Employee* e : dir.inDept(dept)) {
      auto c = comp.find(e->id);
      sum += e->salary + (c == comp.end() ? 0 : c->second.bonusTotal());
    }
    return dept + " payroll " + std::to_string(sum);
  }

 private:
  Directory& dir;
  std::map<std::string, Compensation> comp;
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  Directory dir;
  OrgService org(dir);
  PayrollService pay(dir);
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "hire") {
      std::optional<std::string> manager;
      if (o.has("manager")) manager = o.str("manager");
      dir.add(Employee{o.str("id"), o.str("name"), o.str("dept"), o.num("salary"), manager});
      out.push_back("hired " + o.str("name"));
    } else if (o.op == "chain") out.push_back(org.chain(o.str("id")));
    else if (o.op == "reports") out.push_back(org.reports(o.str("id")));
    else if (o.op == "payroll") out.push_back(pay.payroll(o.str("dept")));
    else if (o.op == "bonus") out.push_back(pay.bonus(o.str("id"), o.dbl("amount")));
    else if (o.op == "raise") out.push_back(pay.raise(o.str("id"), o.dbl("percent")));
    else if (o.op == "move") out.push_back(org.move(o.str("id"), o.str("manager")));
    else if (o.op == "fire") out.push_back(org.fire(o.str("id")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
