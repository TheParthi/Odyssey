class Solution {
    public int solve(int a, int b, String op) {
        boolean left = a != 0;
        if (op.equals("&&")) return left && b != 0 ? 1 : 0;
        return left || b != 0 ? 1 : 0;
    }
}
