class Solution {
    public int solve(String a, String b) {
        int q = (b.length() + a.length() - 1) / a.length();
        String rep = a.repeat(q);
        if (rep.contains(b)) return q;
        if ((rep + a).contains(b)) return q + 1;
        return -1;
    }
}
