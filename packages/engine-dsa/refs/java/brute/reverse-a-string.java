class Solution {
    private String rev(String t) {
        if (t.length() <= 1) return t;
        return rev(t.substring(1)) + t.charAt(0);
    }

    public String solve(String s) {
        return rev(s);
    }
}
