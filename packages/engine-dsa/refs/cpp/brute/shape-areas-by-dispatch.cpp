string solve(vector<Shape>& shapes) {
    string out;
    double total = 0;
    char buf[64];
    for (auto& s : shapes) {
        double area;
        if (s.kind == "circle") area = M_PI * s.dims[0] * s.dims[0];
        else if (s.kind == "rectangle") area = (double)s.dims[0] * s.dims[1];
        else area = (double)s.dims[0] * s.dims[0];
        snprintf(buf, sizeof buf, "%.2f", area);
        out += s.kind + " " + buf + "\n";
        total += area;
    }
    snprintf(buf, sizeof buf, "%.2f", total);
    out += string("total ") + buf;
    return out;
}
