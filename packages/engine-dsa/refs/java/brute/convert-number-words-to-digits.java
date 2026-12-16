class Solution {
    public String solve(String s) {
        String[] words = {"zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"};
        StringBuilder out = new StringBuilder();
        int i = 0;
        while (i < s.length()) {
            int found = -1;
            for (int d = 0; d < 10; d++) {
                if (s.startsWith(words[d], i)) found = d;
            }
            if (found >= 0) {
                out.append(found);
                i += words[found].length();
            } else {
                i++;
            }
        }
        return out.toString();
    }
}
