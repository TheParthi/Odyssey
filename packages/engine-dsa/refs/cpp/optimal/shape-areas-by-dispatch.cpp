static string sadFmt(double x) { char buf[64]; snprintf(buf, sizeof buf, "%.2f", x); return buf; }
string solve(vector<Shape>& shapes) {
    map<string, function<double(const vector<int>&)>> table = {
        {"circle", [](const vector<int>& d) { return M_PI * d[0] * d[0]; }},
        {"rectangle", [](const vector<int>& d) { return (double)d[0] * d[1]; }},
        {"square", [](const vector<int>& d) { return (double)d[0] * d[0]; }},
    };
    string out;
    double total = 0;
    for (auto& s : shapes) {
        auto it = table.find(s.kind);
        double a = (it == table.end() ? table["square"] : it->second)(s.dims);
        total += a;
        out += s.kind + " " + sadFmt(a) + "\n";
    }
    return out + "total " + sadFmt(total);
}
