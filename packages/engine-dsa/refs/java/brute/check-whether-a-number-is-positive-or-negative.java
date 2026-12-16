class Solution {
    public String solve(int n) {
        String text = String.valueOf(n);
        if (text.equals("0")) return "Zero";
        if (text.charAt(0) == '-') return "Negative";
        return "Positive";
    }
}
