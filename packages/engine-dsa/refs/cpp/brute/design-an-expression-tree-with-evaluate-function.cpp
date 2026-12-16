struct ExprNode {
    string val;
    ExprNode* left;
    ExprNode* right;
    ExprNode(string v, ExprNode* l, ExprNode* r) : val(v), left(l), right(r) {}
    long long evaluate() {
        if (left == nullptr) return stoll(val);
        long long x = left->evaluate(), y = right->evaluate();
        if (val == "+") return x + y;
        if (val == "-") return x - y;
        if (val == "*") return x * y;
        return x / y;
    }
};

int solve(vector<string>& postfix) {
    vector<ExprNode*> items;
    for (auto& tok : postfix) items.push_back(new ExprNode(tok, nullptr, nullptr));
    auto isOp = [](const string& s) { return s == "+" || s == "-" || s == "*" || s == "/"; };
    while (items.size() > 1) {
        size_t i = 2;
        while (items[i]->left != nullptr || !isOp(items[i]->val)) i++;
        items[i]->left = items[i - 2];
        items[i]->right = items[i - 1];
        items.erase(items.begin() + (i - 2), items.begin() + i);
    }
    int out = (int)items[0]->evaluate();
    return out;
}
