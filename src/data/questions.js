export const QUESTIONS = [
  {
    questionId: 'q1',
    number: 1,
    title: 'Second Largest Distinct Number',
    shortTitle: 'Second Largest',
    category: 'Arrays • Distinct Logic',
    difficulty: 'Easy',
    description:
      'Given an integer array nums, find and return the second-largest distinct number.\n\n' +
      'If a second-largest distinct value does not exist, return -1.\n\n' +
      '1. Duplicate values must not be counted as separate distinct numbers.\n' +
      '2. Negative integers and zero may appear in the array.\n' +
      '3. Handle single-element arrays and arrays where all elements are identical by returning -1.\n' +
      '4. Return the integer result. Do not print it.',
    inputDescription: 'nums (list[int]): List of integers (may contain duplicates, negatives, or a single element).',
    returnDescription:
      'int: The second-largest distinct integer, or -1 if fewer than two distinct values exist.',
    constraints: [
      '1 <= len(nums) <= 10000',
      '-10^9 <= nums[i] <= 10^9',
      'Return an integer',
    ],
    functionName: 'second_largest',
    functionSignature: 'def second_largest(nums: list[int]) -> int:',
    starterBody: '    # Write your solution here\n    pass',
    comparisonMode: 'exact',
    sampleTestCases: [
      {
        id: 's1',
        input: 'nums = [10, 5, 8, 10, 3]',
        args: [[10, 5, 8, 10, 3]],
        expected: 8,
        explanation: 'Distinct values in descending order are [10, 8, 5, 3]; the second largest is 8.',
      },
      {
        id: 's2',
        input: 'nums = [7, 7, 7]',
        args: [[7, 7, 7]],
        expected: -1,
        explanation: 'Only one distinct value (7) exists, so return -1.',
      },
      {
        id: 's3',
        input: 'nums = [-10, -5, -8, -10]',
        args: [[-10, -5, -8, -10]],
        expected: -8,
        explanation: 'Distinct negative values are -5, -8, -10; the second largest is -8.',
      },
    ],
    submissionTestCases: [
      // Visible 1-3
      { input: 'nums = [10, 5, 8, 10, 3]', args: [[10, 5, 8, 10, 3]], expected: 8 },
      { input: 'nums = [7, 7, 7]', args: [[7, 7, 7]], expected: -1 },
      { input: 'nums = [-10, -5, -8, -10]', args: [[-10, -5, -8, -10]], expected: -8 },
      // Hidden 4-25
      { input: 'nums = [42]', args: [[42]], expected: -1 },
      { input: 'nums = [-1]', args: [[-1]], expected: -1 },
      { input: 'nums = [0]', args: [[0]], expected: -1 },
      { input: 'nums = [-5, -5]', args: [[-5, -5]], expected: -1 },
      { input: 'nums = [0, -1]', args: [[0, -1]], expected: -1 },
      { input: 'nums = [-2, -1]', args: [[-2, -1]], expected: -2 },
      { input: 'nums = [1, 2]', args: [[1, 2]], expected: 1 },
      { input: 'nums = [100, 100, 99]', args: [[100, 100, 99]], expected: 99 },
      { input: 'nums = [100, 99, 99, 50]', args: [[100, 99, 99, 50]], expected: 99 },
      { input: 'nums = [-100, 0, 50, -100]', args: [[-100, 0, 50, -100]], expected: 0 },
      { input: 'nums = [1, 2, 3, 4, 5]', args: [[1, 2, 3, 4, 5]], expected: 4 },
      { input: 'nums = [50, 40, 30, 20, 10]', args: [[50, 40, 30, 20, 10]], expected: 40 },
      { input: 'nums = [-1, -2, -3, -4, -5]', args: [[-1, -2, -3, -4, -5]], expected: -2 },
      { input: 'nums = [12, 35, 1, 10, 34, 1]', args: [[12, 35, 1, 10, 34, 1]], expected: 34 },
      { input: 'nums = [8, 8, 8, -4, -4, -4]', args: [[8, 8, 8, -4, -4, -4]], expected: -4 },
      { input: 'nums = [1000000000, -1000000000, 1000000000]', args: [[1000000000, -1000000000, 1000000000]], expected: -1000000000 },
      { input: 'nums = [-1000000000, -999999999, -1000000000]', args: [[-1000000000, -999999999, -1000000000]], expected: -1000000000 },
      { input: 'nums = [9, 1, 8, 2, 7, 3, 6, 4, 5]', args: [[9, 1, 8, 2, 7, 3, 6, 4, 5]], expected: 8 },
      { input: 'nums = [2, 2, 2, 2, 3]', args: [[2, 2, 2, 2, 3]], expected: 2 },
      {
        input: 'nums = list(range(1, 501))',
        args: [Array.from({ length: 500 }, (_, i) => i + 1)],
        expected: 499,
      },
      {
        input: 'nums = list(range(-500, 1)) + [0, -1]',
        args: [[...Array.from({ length: 501 }, (_, i) => i - 500), 0, -1]],
        expected: -1,
      },
      {
        input: 'nums = [100000000] * 250 + [99999999] * 250',
        args: [[...Array(250).fill(100000000), ...Array(250).fill(99999999)]],
        expected: 99999999,
      },
    ],
  },
  {
    questionId: 'q2',
    number: 2,
    title: 'Move Zeroes to the End',
    shortTitle: 'Move Zeroes',
    category: 'Arrays • Two Pointers',
    difficulty: 'Easy',
    description:
      'Given an integer array nums, move all 0s to the end of the array while maintaining the relative order of all non-zero elements.\n\n' +
      '1. Preserve the original relative order of non-zero elements.\n' +
      '2. Move every zero to the end of the array.\n' +
      '3. Handle arrays containing only zeroes, no zeroes, negative values, and mixed values.\n' +
      '4. Return the resulting list. Do not print it.',
    inputDescription: 'nums (list[int]): List of integers (may include zeroes, negatives, positives).',
    returnDescription:
      'list[int]: List with all zeroes moved to the end and non-zero relative order preserved.',
    constraints: [
      '1 <= len(nums) <= 10000',
      '-10^9 <= nums[i] <= 10^9',
      'Return a list of integers',
    ],
    functionName: 'move_zeroes',
    functionSignature: 'def move_zeroes(nums: list[int]) -> list[int]:',
    starterBody: '    # Write your solution here\n    pass',
    comparisonMode: 'exact',
    sampleTestCases: [
      {
        id: 's1',
        input: 'nums = [0, 1, 0, 3, 12]',
        args: [[0, 1, 0, 3, 12]],
        expected: [1, 3, 12, 0, 0],
        explanation: 'Non-zero values [1, 3, 12] keep their order, followed by both zeroes.',
      },
      {
        id: 's2',
        input: 'nums = [-3, 0, -1, 0, 4]',
        args: [[-3, 0, -1, 0, 4]],
        expected: [-3, -1, 4, 0, 0],
        explanation: 'Negative non-zero values [-3, -1, 4] remain in order before the zeroes.',
      },
      {
        id: 's3',
        input: 'nums = [0, 0, 0]',
        args: [[0, 0, 0]],
        expected: [0, 0, 0],
        explanation: 'All elements are zeroes, so the list remains unchanged.',
      },
    ],
    submissionTestCases: [
      // Visible 1-3
      { input: 'nums = [0, 1, 0, 3, 12]', args: [[0, 1, 0, 3, 12]], expected: [1, 3, 12, 0, 0] },
      { input: 'nums = [-3, 0, -1, 0, 4]', args: [[-3, 0, -1, 0, 4]], expected: [-3, -1, 4, 0, 0] },
      { input: 'nums = [0, 0, 0]', args: [[0, 0, 0]], expected: [0, 0, 0] },
      // Hidden 4-25
      { input: 'nums = [0]', args: [[0]], expected: [0] },
      { input: 'nums = [5]', args: [[5]], expected: [5] },
      { input: 'nums = [-5]', args: [[-5]], expected: [-5] },
      { input: 'nums = [1, 2, 3, 4]', args: [[1, 2, 3, 4]], expected: [1, 2, 3, 4] },
      { input: 'nums = [-1, -2, -3]', args: [[-1, -2, -3]], expected: [-1, -2, -3] },
      { input: 'nums = [0, 0, 0, 1]', args: [[0, 0, 0, 1]], expected: [1, 0, 0, 0] },
      { input: 'nums = [1, 0, 0, 0]', args: [[1, 0, 0, 0]], expected: [1, 0, 0, 0] },
      { input: 'nums = [0, 5, 0, -5, 0, 5]', args: [[0, 5, 0, -5, 0, 5]], expected: [5, -5, 5, 0, 0, 0] },
      { input: 'nums = [4, 2, 4, 0, 0, 3, 0, 5, 1, 0]', args: [[4, 2, 4, 0, 0, 3, 0, 5, 1, 0]], expected: [4, 2, 4, 3, 5, 1, 0, 0, 0, 0] },
      { input: 'nums = [0, -10, 20, 0, -30]', args: [[0, -10, 20, 0, -30]], expected: [-10, 20, -30, 0, 0] },
      { input: 'nums = [9, 0, 8, 0, 7, 0]', args: [[9, 0, 8, 0, 7, 0]], expected: [9, 8, 7, 0, 0, 0] },
      { input: 'nums = [0, 0, 7, 8, 9]', args: [[0, 0, 7, 8, 9]], expected: [7, 8, 9, 0, 0] },
      { input: 'nums = [1000000000, 0, -1000000000]', args: [[1000000000, 0, -1000000000]], expected: [1000000000, -1000000000, 0] },
      { input: 'nums = [0, 1, 0, 1, 0, 1]', args: [[0, 1, 0, 1, 0, 1]], expected: [1, 1, 1, 0, 0, 0] },
      { input: 'nums = [2, 3, 0, 0, 0, 4, 5]', args: [[2, 3, 0, 0, 0, 4, 5]], expected: [2, 3, 4, 5, 0, 0, 0] },
      { input: 'nums = [0, 0, 0, 0, 0, 0]', args: [[0, 0, 0, 0, 0, 0]], expected: [0, 0, 0, 0, 0, 0] },
      { input: 'nums = [-1, 0, -1, 0]', args: [[-1, 0, -1, 0]], expected: [-1, -1, 0, 0] },
      { input: 'nums = [10, 20, 0, 30]', args: [[10, 20, 0, 30]], expected: [10, 20, 30, 0] },
      { input: 'nums = [0, 99]', args: [[0, 99]], expected: [99, 0] },
      { input: 'nums = [99, 0]', args: [[99, 0]], expected: [99, 0] },
      {
        input: 'nums = [0] * 100 + [1, 2, 3, 4, 5]',
        args: [[...Array(100).fill(0), 1, 2, 3, 4, 5]],
        expected: [1, 2, 3, 4, 5, ...Array(100).fill(0)],
      },
      {
        input: 'nums = [i if i % 2 != 0 else 0 for i in range(1, 201)]',
        args: [Array.from({ length: 200 }, (_, idx) => ((idx + 1) % 2 !== 0 ? idx + 1 : 0))],
        expected: [
          ...Array.from({ length: 100 }, (_, idx) => idx * 2 + 1),
          ...Array(100).fill(0),
        ],
      },
    ],
  },
  {
    questionId: 'q3',
    number: 3,
    title: 'Maximum Consecutive Ones',
    shortTitle: 'Max Consecutive 1s',
    category: 'Arrays • Linear Scan',
    difficulty: 'Easy',
    description:
      'Given a binary array nums (containing only 0s and 1s), find and return the maximum number of consecutive 1s in the array.\n\n' +
      '1. Handle empty arrays by returning 0.\n' +
      '2. Handle all-zero arrays (return 0) and all-one arrays (return len(nums)).\n' +
      '3. Handle alternating 0s and 1s.\n' +
      '4. Return the integer result. Do not print it.',
    inputDescription: 'nums (list[int]): Binary array containing only 0s and 1s (may be empty).',
    returnDescription:
      'int: Maximum length of a contiguous subarray consisting solely of 1s.',
    constraints: [
      '0 <= len(nums) <= 10000',
      'nums[i] is either 0 or 1',
      'Return an integer',
    ],
    functionName: 'max_consecutive_ones',
    functionSignature: 'def max_consecutive_ones(nums: list[int]) -> int:',
    starterBody: '    # Write your solution here\n    pass',
    comparisonMode: 'exact',
    sampleTestCases: [
      {
        id: 's1',
        input: 'nums = [1, 1, 0, 1, 1, 1]',
        args: [[1, 1, 0, 1, 1, 1]],
        expected: 3,
        explanation: 'The longest contiguous streak of 1s is at the end with length 3.',
      },
      {
        id: 's2',
        input: 'nums = [0, 0, 0, 0]',
        args: [[0, 0, 0, 0]],
        expected: 0,
        explanation: 'No 1s appear in the array, so the maximum consecutive 1s is 0.',
      },
      {
        id: 's3',
        input: 'nums = []',
        args: [[]],
        expected: 0,
        explanation: 'An empty array contains no 1s, so return 0.',
      },
    ],
    submissionTestCases: [
      // Visible 1-3
      { input: 'nums = [1, 1, 0, 1, 1, 1]', args: [[1, 1, 0, 1, 1, 1]], expected: 3 },
      { input: 'nums = [0, 0, 0, 0]', args: [[0, 0, 0, 0]], expected: 0 },
      { input: 'nums = []', args: [[]], expected: 0 },
      // Hidden 4-25
      { input: 'nums = [1]', args: [[1]], expected: 1 },
      { input: 'nums = [0]', args: [[0]], expected: 0 },
      { input: 'nums = [1, 1, 1, 1, 1]', args: [[1, 1, 1, 1, 1]], expected: 5 },
      { input: 'nums = [1, 0, 1, 0, 1, 0]', args: [[1, 0, 1, 0, 1, 0]], expected: 1 },
      { input: 'nums = [0, 1, 0, 1, 0, 1]', args: [[0, 1, 0, 1, 0, 1]], expected: 1 },
      { input: 'nums = [1, 0, 1, 1, 0, 1]', args: [[1, 0, 1, 1, 0, 1]], expected: 2 },
      { input: 'nums = [1, 1, 1, 0, 1, 1]', args: [[1, 1, 1, 0, 1, 1]], expected: 3 },
      { input: 'nums = [0, 1, 1, 1, 1, 0]', args: [[0, 1, 1, 1, 1, 0]], expected: 4 },
      { input: 'nums = [0, 0, 1, 1, 1]', args: [[0, 0, 1, 1, 1]], expected: 3 },
      { input: 'nums = [1, 1, 1, 0, 0]', args: [[1, 1, 1, 0, 0]], expected: 3 },
      { input: 'nums = [1, 1, 0, 1, 1, 0, 1, 1, 1, 1]', args: [[1, 1, 0, 1, 1, 0, 1, 1, 1, 1]], expected: 4 },
      { input: 'nums = [0, 0, 0, 1, 0, 0]', args: [[0, 0, 0, 1, 0, 0]], expected: 1 },
      { input: 'nums = [1, 1, 1, 1, 0, 1, 1, 1]', args: [[1, 1, 1, 1, 0, 1, 1, 1]], expected: 4 },
      { input: 'nums = [0, 1, 1, 0, 1, 1, 1, 0, 1]', args: [[0, 1, 1, 0, 1, 1, 1, 0, 1]], expected: 3 },
      { input: 'nums = [1, 0, 0, 0, 1]', args: [[1, 0, 0, 0, 1]], expected: 1 },
      { input: 'nums = [0, 1]', args: [[0, 1]], expected: 1 },
      { input: 'nums = [1, 0]', args: [[1, 0]], expected: 1 },
      { input: 'nums = [1, 1]', args: [[1, 1]], expected: 2 },
      { input: 'nums = [0, 0]', args: [[0, 0]], expected: 0 },
      {
        input: 'nums = [1] * 500',
        args: [Array(500).fill(1)],
        expected: 500,
      },
      {
        input: 'nums = [0] * 500',
        args: [Array(500).fill(0)],
        expected: 0,
      },
      {
        input: 'nums = [1, 0] * 100 + [1] * 25 + [0] + [1] * 10',
        args: [[...Array.from({ length: 200 }, (_, i) => (i % 2 === 0 ? 1 : 0)), ...Array(25).fill(1), 0, ...Array(10).fill(1)]],
        expected: 25,
      },
    ],
  },
  {
    questionId: 'q4',
    number: 4,
    title: 'Array Rotation',
    shortTitle: 'Array Rotation',
    category: 'Arrays • Rotation',
    difficulty: 'Easy',
    description:
      'Given an integer array nums and a non-negative integer k, rotate the array to the right by k positions and return the rotated list.\n\n' +
      '1. Handle k = 0 (no rotation).\n' +
      '2. Handle k equal to or greater than len(nums) (wrap around using modulo).\n' +
      '3. Handle empty arrays and single-element arrays.\n' +
      '4. Return the rotated list. Do not print it.',
    inputDescription:
      'nums (list[int]): List of integers (may be empty).\nk (int): Non-negative number of right rotations.',
    returnDescription:
      'list[int]: The array rotated to the right by k positions.',
    constraints: [
      '0 <= len(nums) <= 10000',
      '-10^9 <= nums[i] <= 10^9',
      '0 <= k <= 10^9',
      'Return a list of integers',
    ],
    functionName: 'rotate_array',
    functionSignature: 'def rotate_array(nums: list[int], k: int) -> list[int]:',
    starterBody: '    # Write your solution here\n    pass',
    comparisonMode: 'exact',
    sampleTestCases: [
      {
        id: 's1',
        input: 'nums = [1, 2, 3, 4, 5, 6, 7], k = 3',
        args: [[1, 2, 3, 4, 5, 6, 7], 3],
        expected: [5, 6, 7, 1, 2, 3, 4],
        explanation: 'Rotating right by 3 moves the last 3 elements [5, 6, 7] to the front.',
      },
      {
        id: 's2',
        input: 'nums = [10, 20, 30], k = 5',
        args: [[10, 20, 30], 5],
        expected: [20, 30, 10],
        explanation: 'Since k = 5 > len(nums) = 3, effective rotation is 5 % 3 = 2.',
      },
      {
        id: 's3',
        input: 'nums = [1, 2, 3], k = 0',
        args: [[1, 2, 3], 0],
        expected: [1, 2, 3],
        explanation: 'When k = 0, the array remains unchanged.',
      },
    ],
    submissionTestCases: [
      // Visible 1-3
      { input: 'nums = [1, 2, 3, 4, 5, 6, 7], k = 3', args: [[1, 2, 3, 4, 5, 6, 7], 3], expected: [5, 6, 7, 1, 2, 3, 4] },
      { input: 'nums = [10, 20, 30], k = 5', args: [[10, 20, 30], 5], expected: [20, 30, 10] },
      { input: 'nums = [1, 2, 3], k = 0', args: [[1, 2, 3], 0], expected: [1, 2, 3] },
      // Hidden 4-25
      { input: 'nums = [], k = 0', args: [[], 0], expected: [] },
      { input: 'nums = [], k = 5', args: [[], 5], expected: [] },
      { input: 'nums = [42], k = 0', args: [[42], 0], expected: [42] },
      { input: 'nums = [42], k = 100', args: [[42], 100], expected: [42] },
      { input: 'nums = [1, 2, 3, 4], k = 4', args: [[1, 2, 3, 4], 4], expected: [1, 2, 3, 4] },
      { input: 'nums = [1, 2, 3, 4], k = 8', args: [[1, 2, 3, 4], 8], expected: [1, 2, 3, 4] },
      { input: 'nums = [1, 2], k = 1', args: [[1, 2], 1], expected: [2, 1] },
      { input: 'nums = [1, 2], k = 2', args: [[1, 2], 2], expected: [1, 2] },
      { input: 'nums = [1, 2], k = 3', args: [[1, 2], 3], expected: [2, 1] },
      { input: 'nums = [-1, -100, 3, 99], k = 2', args: [[-1, -100, 3, 99], 2], expected: [3, 99, -1, -100] },
      { input: 'nums = [5, -2, 0, 8], k = 1', args: [[5, -2, 0, 8], 1], expected: [8, 5, -2, 0] },
      { input: 'nums = [5, -2, 0, 8], k = 7', args: [[5, -2, 0, 8], 7], expected: [-2, 0, 8, 5] },
      { input: 'nums = [1, 2, 3, 4, 5], k = 1000000003', args: [[1, 2, 3, 4, 5], 1000000003], expected: [3, 4, 5, 1, 2] },
      { input: 'nums = [7, 7, 7, 7], k = 3', args: [[7, 7, 7, 7], 3], expected: [7, 7, 7, 7] },
      { input: 'nums = [0, 1, 2], k = 1', args: [[0, 1, 2], 1], expected: [2, 0, 1] },
      { input: 'nums = [0, 1, 2], k = 2', args: [[0, 1, 2], 2], expected: [1, 2, 0] },
      { input: 'nums = [10, 20, 30, 40, 50, 60], k = 4', args: [[10, 20, 30, 40, 50, 60], 4], expected: [30, 40, 50, 60, 10, 20] },
      { input: 'nums = [-10, -20, -30], k = 1', args: [[-10, -20, -30], 1], expected: [-30, -10, -20] },
      { input: 'nums = [1, 2, 3, 4, 5, 6], k = 5', args: [[1, 2, 3, 4, 5, 6], 5], expected: [2, 3, 4, 5, 6, 1] },
      { input: 'nums = [100, 200, 300, 400], k = 999', args: [[100, 200, 300, 400], 999], expected: [200, 300, 400, 100] },
      {
        input: 'nums = list(range(1, 201)), k = 50',
        args: [Array.from({ length: 200 }, (_, i) => i + 1), 50],
        expected: [
          ...Array.from({ length: 50 }, (_, i) => 151 + i),
          ...Array.from({ length: 150 }, (_, i) => 1 + i),
        ],
      },
      {
        input: 'nums = list(range(1, 201)), k = 200',
        args: [Array.from({ length: 200 }, (_, i) => i + 1), 200],
        expected: Array.from({ length: 200 }, (_, i) => i + 1),
      },
    ],
  },
  {
    questionId: 'q5',
    number: 5,
    title: 'Sort 0s, 1s and 2s',
    shortTitle: 'Sort 0s 1s 2s',
    category: 'Arrays • Three-Way Partition',
    difficulty: 'Easy',
    description:
      'Given an array nums containing only 0s, 1s, and 2s, sort the elements in ascending order and return the sorted list.\n\n' +
      '1. All 0s must appear first, followed by all 1s, followed by all 2s.\n' +
      '2. Handle empty arrays, single-element arrays, and arrays containing only one distinct value.\n' +
      '3. Return the sorted list. Do not print it.',
    inputDescription: 'nums (list[int]): Array containing only 0, 1, and 2 (may be empty).',
    returnDescription:
      'list[int]: The array sorted in ascending order.',
    constraints: [
      '0 <= len(nums) <= 10000',
      'nums[i] is 0, 1, or 2',
      'Return a list of integers',
    ],
    functionName: 'sort_012',
    functionSignature: 'def sort_012(nums: list[int]) -> list[int]:',
    starterBody: '    # Write your solution here\n    pass',
    comparisonMode: 'exact',
    sampleTestCases: [
      {
        id: 's1',
        input: 'nums = [2, 0, 2, 1, 1, 0]',
        args: [[2, 0, 2, 1, 1, 0]],
        expected: [0, 0, 1, 1, 2, 2],
        explanation: 'All 0s come first, followed by 1s, then 2s.',
      },
      {
        id: 's2',
        input: 'nums = [2, 0, 1]',
        args: [[2, 0, 1]],
        expected: [0, 1, 2],
        explanation: 'Sorted ascending order is [0, 1, 2].',
      },
      {
        id: 's3',
        input: 'nums = []',
        args: [[]],
        expected: [],
        explanation: 'An empty array remains empty.',
      },
    ],
    submissionTestCases: [
      // Visible 1-3
      { input: 'nums = [2, 0, 2, 1, 1, 0]', args: [[2, 0, 2, 1, 1, 0]], expected: [0, 0, 1, 1, 2, 2] },
      { input: 'nums = [2, 0, 1]', args: [[2, 0, 1]], expected: [0, 1, 2] },
      { input: 'nums = []', args: [[]], expected: [] },
      // Hidden 4-25
      { input: 'nums = [0]', args: [[0]], expected: [0] },
      { input: 'nums = [1]', args: [[1]], expected: [1] },
      { input: 'nums = [2]', args: [[2]], expected: [2] },
      { input: 'nums = [0, 0, 0, 0]', args: [[0, 0, 0, 0]], expected: [0, 0, 0, 0] },
      { input: 'nums = [1, 1, 1, 1]', args: [[1, 1, 1, 1]], expected: [1, 1, 1, 1] },
      { input: 'nums = [2, 2, 2, 2]', args: [[2, 2, 2, 2]], expected: [2, 2, 2, 2] },
      { input: 'nums = [0, 1, 2]', args: [[0, 1, 2]], expected: [0, 1, 2] },
      { input: 'nums = [2, 1, 0]', args: [[2, 1, 0]], expected: [0, 1, 2] },
      { input: 'nums = [1, 0, 1, 0]', args: [[1, 0, 1, 0]], expected: [0, 0, 1, 1] },
      { input: 'nums = [2, 1, 2, 1]', args: [[2, 1, 2, 1]], expected: [1, 1, 2, 2] },
      { input: 'nums = [2, 0, 2, 0]', args: [[2, 0, 2, 0]], expected: [0, 0, 2, 2] },
      { input: 'nums = [2, 2, 1, 1, 0, 0]', args: [[2, 2, 1, 1, 0, 0]], expected: [0, 0, 1, 1, 2, 2] },
      { input: 'nums = [0, 2, 1, 2, 0, 1, 2, 0]', args: [[0, 2, 1, 2, 0, 1, 2, 0]], expected: [0, 0, 0, 1, 1, 2, 2, 2] },
      { input: 'nums = [1, 2, 0, 1, 2, 0, 1]', args: [[1, 2, 0, 1, 2, 0, 1]], expected: [0, 0, 1, 1, 1, 2, 2] },
      { input: 'nums = [2, 2, 2, 0, 0, 1]', args: [[2, 2, 2, 0, 0, 1]], expected: [0, 0, 1, 2, 2, 2] },
      { input: 'nums = [1, 0, 2, 2, 1, 0, 0, 1, 2]', args: [[1, 0, 2, 2, 1, 0, 0, 1, 2]], expected: [0, 0, 0, 1, 1, 1, 2, 2, 2] },
      { input: 'nums = [0, 0, 1, 1, 2, 2]', args: [[0, 0, 1, 1, 2, 2]], expected: [0, 0, 1, 1, 2, 2] },
      { input: 'nums = [2, 1]', args: [[2, 1]], expected: [1, 2] },
      { input: 'nums = [1, 0]', args: [[1, 0]], expected: [0, 1] },
      { input: 'nums = [2, 0]', args: [[2, 0]], expected: [0, 2] },
      {
        input: 'nums = [2, 1, 0] * 100',
        args: [Array.from({ length: 300 }, (_, i) => 2 - (i % 3))],
        expected: [...Array(100).fill(0), ...Array(100).fill(1), ...Array(100).fill(2)],
      },
      {
        input: 'nums = [2] * 150 + [0] * 100 + [1] * 50',
        args: [[...Array(150).fill(2), ...Array(100).fill(0), ...Array(50).fill(1)]],
        expected: [...Array(100).fill(0), ...Array(50).fill(1), ...Array(150).fill(2)],
      },
    ],
  },
];

export function getQuestionById(questionId) {
  return QUESTIONS.find((q) => q.questionId === questionId) || QUESTIONS[0];
}
