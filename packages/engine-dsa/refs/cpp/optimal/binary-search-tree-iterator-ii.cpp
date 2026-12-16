class Solution {
    vector<int> seen;
    vector<TreeNode*> stack;
    int at = -1;
    void pushLeft(TreeNode* n) {
        while (n != nullptr) { stack.push_back(n); n = n->left; }
    }
public:
    Solution(TreeNode* root) {
        pushLeft(root);
    }

    int next() {
        at++;
        if (at == (int)seen.size()) {
            TreeNode* n = stack.back(); stack.pop_back();
            seen.push_back(n->val);
            pushLeft(n->right);
        }
        return seen[at];
    }

    int prev() {
        at--;
        return seen[at];
    }

    bool hasPrev() {
        return at > 0;
    }

    bool hasNext() {
        return at < (int)seen.size() - 1 || !stack.empty();
    }
};
