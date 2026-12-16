struct SubNode {
    map<char, SubNode*> next;
};

int solve(string& s) {
    SubNode* root = new SubNode();
    int count = 1;
    for (size_t i = 0; i < s.size(); i++) {
        SubNode* node = root;
        for (size_t j = i; j < s.size(); j++) {
            auto it = node->next.find(s[j]);
            if (it == node->next.end()) {
                it = node->next.emplace(s[j], new SubNode()).first;
                count++;
            }
            node = it->second;
        }
    }
    return count;
}
