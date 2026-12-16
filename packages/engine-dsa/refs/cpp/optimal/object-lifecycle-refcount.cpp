string solve(vector<Event>& events) {
    unordered_map<string, int> refs;
    vector<string> order;
    unordered_set<string> ever;
    vector<string> destroyed;
    int errors = 0;
    for (auto& e : events) {
        auto it = refs.find(e.name);
        if (e.act == "new") {
            if (ever.count(e.name)) errors++;
            else { ever.insert(e.name); refs[e.name] = 1; order.push_back(e.name); }
        } else if (it == refs.end()) errors++;
        else if (e.act == "share") it->second++;
        else if (it->second == 1) { refs.erase(it); destroyed.push_back(e.name); }
        else it->second--;
    }
    auto join = [](const vector<string>& v) { if (v.empty()) return string("none"); string s; for (size_t i = 0; i < v.size(); i++) { if (i) s += ", "; s += v[i]; } return s; };
    vector<string> leaked;
    for (auto& n : order) if (refs.count(n)) leaked.push_back(n);
    return "destroyed: " + join(destroyed) + "; leaked: " + join(leaked) + "; errors: " + to_string(errors);
}
