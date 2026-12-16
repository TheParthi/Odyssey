class Solution {
    public String solve(int roll, String name) {
        Object[] record = { roll, name };
        return record[1] + "\n" + record[0];
    }
}
