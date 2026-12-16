class Solution {
public:
    set<string> dirs{"/"};
    map<string, string> files;

    Solution() {
    }

    void mkdir(string& a1) {
        vector<string> parts;
        size_t start = 0;
        while (true) {
            size_t p = a1.find('/', start);
            parts.push_back(a1.substr(start, p == string::npos ? string::npos : p - start));
            if (p == string::npos) break;
            start = p + 1;
        }
        for (size_t k = 2; k <= parts.size(); k++) {
            string s;
            for (size_t i = 0; i < k; i++) { if (i) s += "/"; s += parts[i]; }
            dirs.insert(s);
        }
    }

    void add(string& a1, string& a2) {
        files[a1] += a2;
    }

    vector<string> ls(string& a1) {
        if (files.count(a1)) return {a1.substr(a1.rfind('/') + 1)};
        string prefix = a1 == "/" ? "/" : a1 + "/";
        vector<string> all(dirs.begin(), dirs.end());
        for (auto& kv : files) all.push_back(kv.first);
        vector<string> names;
        for (auto& p : all)
            if (p.size() > prefix.size() && p.compare(0, prefix.size(), prefix) == 0 && p.find('/', prefix.size()) == string::npos)
                names.push_back(p.substr(prefix.size()));
        sort(names.begin(), names.end());
        return names;
    }

    string read(string& a1) {
        return files[a1];
    }
};
