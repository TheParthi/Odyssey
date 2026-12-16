class Solution {
    public Result[] solve(int[] roll, String[] names) {
        Result[] students = new Result[roll.length];
        for (int i = 0; i < roll.length; i++) {
            Result s = new Result();
            s.roll = roll[i];
            s.name = names[i];
            students[i] = s;
        }
        return students;
    }
}
