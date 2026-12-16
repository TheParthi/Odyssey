class Solution {
    vector<int> vals;
    int at = -1;
    void fill(TreeNode* node) {
        if (node == nullptr) return;
        fill(node->left);
        vals.push_back(node->val);
        fill(node->right);
    }
public:
    Solution(TreeNode* root) {
        fill(root);
    }

    int next() {
        at++;
        return vals[at];
    }

    int prev() {
        at--;
        return vals[at];
    }

    bool hasPrev() {
        return at > 0;
    }

    bool hasNext() {
        return at < (int)vals.size() - 1;
    }
};
