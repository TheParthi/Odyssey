class ValidWordAbbr {
    const vector<string>& dict;

    static string abbr(const string& w) {
        if (w.size() <= 2) {
            return w;
        }
        return w.front() + to_string(w.size() - 2) + w.back();
    }

public:
    ValidWordAbbr(const vector<string>& dictionary) : dict(dictionary) {}

    bool isUnique(const string& word) {
        string target = abbr(word);
        for (const string& d : dict) {
            if (abbr(d) == target && d != word) {
                return false;
            }
        }
        return true;
    }
};

vector<bool> solve(vector<string>& dictionary, vector<string>& queries) {
    ValidWordAbbr checker(dictionary);
    vector<bool> out;
    for (const string& q : queries) {
        out.push_back(checker.isUnique(q));
    }
    return out;
}
