class Solution {
    public boolean solve(String s, String t) {
        String a = s.length() <= t.length() ? s : t;
        String b = s.length() <= t.length() ? t : s;
        if (b.length() - a.length() > 1) return false;
        for (int i = 0; i < a.length(); i++) {
            if (a.charAt(i) != b.charAt(i)) {
                int skip = a.length() == b.length() ? 1 : 0;
                for (int k = i + skip; k < a.length(); k++)
                    if (a.charAt(k) != b.charAt(k + 1 - skip)) return false;
                return true;
            }
        }
        return b.length() - a.length() == 1;
    }
}
