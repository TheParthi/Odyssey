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
    vector<ExprNode*> stack;
    for (auto& tok : postfix) {
        if (tok.size() == 1 && string("+-*/").find(tok) != string::npos) {
            ExprNode* right = stack.back(); stack.pop_back();
            ExprNode* left = stack.back(); stack.pop_back();
            stack.push_back(new ExprNode(tok, left, right));
        } else {
            stack.push_back(new ExprNode(tok, nullptr, nullptr));
        }
    }
    return (int)stack[0]->evaluate();
}
