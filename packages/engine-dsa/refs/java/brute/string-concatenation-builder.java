class Solution {
    public String solve(String str1, String str2) {
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < str1.length(); i++) out.append(str1.charAt(i));
        for (int j = 0; j < str2.length(); j++) out.append(str2.charAt(j));
        return out.toString();
    }
}
