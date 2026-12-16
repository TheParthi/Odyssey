class Solution {
    private int overlap(String a, String b) {
        String t = b + "#" + a;
        int[] pi = new int[t.length()];
        for (int i = 1; i < t.length(); i++) {
            int j = pi[i - 1];
            while (j > 0 && t.charAt(i) != t.charAt(j)) j = pi[j - 1];
            if (t.charAt(i) == t.charAt(j)) j++;
            pi[i] = j;
        }
        return pi[t.length() - 1];
    }

    public String solve(String s1, String s2) {
        if (s1.contains(s2)) return s1;
        if (s2.contains(s1)) return s2;
        String first = s1 + s2.substring(overlap(s1, s2));
        String second = s2 + s1.substring(overlap(s2, s1));
        if (first.length() != second.length()) return first.length() < second.length() ? first : second;
        return first.compareTo(second) < 0 ? first : second;
    }
}
