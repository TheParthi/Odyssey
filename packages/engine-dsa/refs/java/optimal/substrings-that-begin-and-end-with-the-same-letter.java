class Solution {
    public int solve(String s) {
        int[] seen = new int[26];
        int count = 0;
        for (int i = 0; i < s.length(); i++) {
            int c = s.charAt(i) - 'a';
            seen[c]++;
            count += seen[c];
        }
        return count;
    }
}
