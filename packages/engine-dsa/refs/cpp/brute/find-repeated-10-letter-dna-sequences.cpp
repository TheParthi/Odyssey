vector<string> solve(string& s) {
    vector<string> found;
    for (size_t i = 0; i + 10 <= s.size(); i++) {
        string piece = s.substr(i, 10);
        for (size_t j = i + 1; j + 10 <= s.size(); j++)
            if (s.compare(j, 10, piece) == 0 && find(found.begin(), found.end(), piece) == found.end()) found.push_back(piece);
    }
    return found;
}
