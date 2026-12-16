class Solution {
    public String solve(int k) {
        String bits = Integer.toBinaryString(k + 1);
        StringBuilder a = new StringBuilder();
        for (int i = 1; i < bits.length(); i++) a.append(bits.charAt(i) == '0' ? '4' : '7');
        return a.toString();
    }
}
