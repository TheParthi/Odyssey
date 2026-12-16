class Solution {
    public String solve(int a, int b) {
        if (a > b) return "First";
        else if (a < b) return "Second";
        else return "Equal";
    }
}
