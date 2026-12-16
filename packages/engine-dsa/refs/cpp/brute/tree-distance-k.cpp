static vector<TreeNode*> toTargetD, pathD;
static vector<int> outD;
static int targetD, KD;

static bool findD(TreeNode* node) {
    if (!node) return false;
    toTargetD.push_back(node);
    if (node->val == targetD || findD(node->left) || findD(node->right)) return true;
    toTargetD.pop_back();
    return false;
}

static void walkD(TreeNode* node) {
    if (!node) return;
    pathD.push_back(node);
    size_t c = 0;
    while (c < pathD.size() && c < toTargetD.size() && pathD[c] == toTargetD[c]) c++;
    if ((int)(pathD.size() - c + toTargetD.size() - c) == KD) outD.push_back(node->val);
    walkD(node->left);
    walkD(node->right);
    pathD.pop_back();
}

vector<int> solve(TreeNode* tree, int target, int k) {
    toTargetD.clear();
    pathD.clear();
    outD.clear();
    targetD = target;
    KD = k;
    findD(tree);
    walkD(tree);
    sort(outD.begin(), outD.end());
    return outD;
}
