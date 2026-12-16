string solve(vector<Event>& events) {
    struct Rec { string name; int refs; bool alive; };
    vector<Rec> objects;
    vector<string> destroyed;
    int errors = 0;
    for (auto& e : events) {
        Rec* obj = nullptr;
        for (auto& o : objects) if (o.name == e.name) { obj = &o; break; }
        if (e.act == "new") {
            if (obj != nullptr) { errors++; continue; }
            objects.push_back({e.name, 1, true});
            continue;
        }
        if (obj == nullptr || !obj->alive) { errors++; continue; }
        obj->refs += e.act == "share" ? 1 : -1;
        if (obj->refs == 0) { obj->alive = false; destroyed.push_back(e.name); }
    }
    auto join = [](const vector<string>& v) {
        string s;
        for (size_t i = 0; i < v.size(); i++) { if (i) s += ", "; s += v[i]; }
        return s;
    };
    vector<string> leaked;
    for (auto& o : objects) if (o.alive) leaked.push_back(o.name);
    string d = join(destroyed), l = join(leaked);
    return "destroyed: " + (d.empty() ? string("none") : d) + "; leaked: " + (l.empty() ? string("none") : l) + "; errors: " + to_string(errors);
}
