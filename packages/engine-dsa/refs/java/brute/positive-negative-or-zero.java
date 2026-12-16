class Solution {
    public String solve(int N) {
        String text = String.valueOf(N);
        if (text.charAt(0) == '-') return "Negative";
        boolean allZero = true;
        for (char ch : text.toCharArray()) if (ch != '0') allZero = false;
        if (allZero) return "Zero";
        return "Positive";
    }
}
