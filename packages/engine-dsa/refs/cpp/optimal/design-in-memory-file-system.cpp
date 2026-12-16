class Solution {
    vector<map<string, int>> kids;
    vector<string> content;
    vector<bool> isFile;

    int walk(const string& path) {
        int node = 0;
        string name;
        for (size_t i = 0; i <= path.size(); i++) {
            if (i == path.size() || path[i] == '/') {
                if (!name.empty()) {
                    auto it = kids[node].find(name);
                    int nx;
                    if (it == kids[node].end()) {
                        nx = kids.size();
                        kids[node][name] = nx;
                        kids.push_back({}); content.push_back(""); isFile.push_back(false);
                    } else nx = it->second;
                    node = nx;
                }
                name.clear();
            } else name += path[i];
        }
        return node;
    }

public:
    Solution() {
        kids.push_back({}); content.push_back(""); isFile.push_back(false);
    }

    void mkdir(string& a1) {
        walk(a1);
    }

    void add(string& a1, string& a2) {
        int node = walk(a1);
        isFile[node] = true;
        content[node] += a2;
    }

    vector<string> ls(string& a1) {
        int node = walk(a1);
        if (isFile[node]) return { a1.substr(a1.rfind('/') + 1) };
        vector<string> out;
        for (auto& p : kids[node]) out.push_back(p.first);
        return out;
    }

    string read(string& a1) {
        return content[walk(a1)];
    }
};
