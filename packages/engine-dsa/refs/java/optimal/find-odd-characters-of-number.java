class Solution {
    static final String[] WORDS = { "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine" };
    public int solve(int n) {
        int[] cnt = new int[26];
        for (char d : String.valueOf(n).toCharArray()) for (char c : WORDS[d - '0'].toCharArray()) cnt[c - 'a']++;
        int odd = 0;
        for (int c : cnt) if (c % 2 == 1) odd++;
        return odd;
    }
}
