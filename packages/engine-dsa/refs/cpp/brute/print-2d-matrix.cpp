string solve(vector<vector<int>>& matrix) {
    vector<string> lines;
    for (auto& row : matrix) {
        vector<string> parts;
        for (int v : row) parts.push_back(to_string(v));
        string line;
        for (size_t i = 0; i < parts.size(); i++) {
            if (i > 0) line += ' ';
            line += parts[i];
        }
        lines.push_back(line);
    }
    string out;
    for (size_t i = 0; i < lines.size(); i++) {
        if (i > 0) out += '\n';
        out += lines[i];
    }
    return out;
}
