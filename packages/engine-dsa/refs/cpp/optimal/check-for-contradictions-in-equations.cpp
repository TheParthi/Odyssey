bool solve(vector<vector<string>>& equations, vector<double>& values) {
    unordered_map<string, string> parent;
    unordered_map<string, double> ratio;
    unordered_map<string, int> size;
    for (size_t i = 0; i < equations.size(); i++) {
        string a = equations[i][0], b = equations[i][1];
        for (const string& name : {a, b}) {
            if (!parent.count(name)) {
                parent[name] = name;
                ratio[name] = 1.0;
                size[name] = 1;
            }
        }
        string ra = a;
        double wa = 1;
        while (parent[ra] != ra) {
            wa *= ratio[ra];
            ra = parent[ra];
        }
        string rb = b;
        double wb = 1;
        while (parent[rb] != rb) {
            wb *= ratio[rb];
            rb = parent[rb];
        }
        if (ra == rb) {
            if (fabs(wa / wb - values[i]) >= 1e-5) return true;
        } else if (size[ra] < size[rb]) {
            parent[ra] = rb;
            ratio[ra] = values[i] * wb / wa;
            size[rb] += size[ra];
        } else {
            parent[rb] = ra;
            ratio[rb] = wa / (values[i] * wb);
            size[ra] += size[rb];
        }
    }
    return false;
}
