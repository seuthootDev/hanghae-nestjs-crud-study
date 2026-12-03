import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { BoardService } from './board.service';
import { BoardRepository } from './board.repository';

describe('BoardService', () => {
  const boardId = '507f1f77bcf86cd799439011';
  const board = {
    _id: boardId,
    title: '제목',
    content: '내용',
    password: 'hashed',
    userId: 'user-1',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  let repository: jest.Mocked<
    Pick<
      BoardRepository,
      | 'findOne'
      | 'updateBoard'
      | 'deleteBoard'
      | 'verifyPassword'
      | 'getUserNicknameById'
    >
  >;
  let service: BoardService;

  beforeEach(() => {
    repository = {
      findOne: jest.fn(),
      updateBoard: jest.fn(),
      deleteBoard: jest.fn(),
      verifyPassword: jest.fn(),
      getUserNicknameById: jest.fn().mockResolvedValue('닉네임'),
    };
    service = new BoardService(repository as unknown as BoardRepository);
  });

  describe('findOne', () => {
    it('형식이 잘못된 ID면 BadRequestException을 던진다', async () => {
      await expect(service.findOne('invalid-id')).rejects.toThrow(
        BadRequestException,
      );
      expect(repository.findOne).not.toHaveBeenCalled();
    });

    it('게시글이 없으면 null을 반환한다', async () => {
      repository.findOne.mockResolvedValue(null);
      await expect(service.findOne(boardId)).resolves.toBeNull();
    });
  });

  describe('updateBoard', () => {
    it('형식이 잘못된 ID면 BadRequestException을 던진다', async () => {
      await expect(
        service.updateBoard('invalid-id', {}, 'user-1', 'pw'),
      ).rejects.toThrow(BadRequestException);
    });

    it('게시글이 없으면 NotFoundException을 던진다', async () => {
      repository.findOne.mockResolvedValue(null);
      await expect(
        service.updateBoard(boardId, {}, 'user-1', 'pw'),
      ).rejects.toThrow(NotFoundException);
    });

    it('수정 도중 게시글이 사라지면 NotFoundException을 던진다', async () => {
      repository.findOne.mockResolvedValue(board as any);
      repository.verifyPassword.mockResolvedValue(true);
      repository.updateBoard.mockResolvedValue(null);
      await expect(
        service.updateBoard(boardId, {}, 'user-1', 'pw'),
      ).rejects.toThrow(NotFoundException);
    });

    it('작성자가 아니면 UnauthorizedException을 던진다', async () => {
      repository.findOne.mockResolvedValue(board as any);
      await expect(
        service.updateBoard(boardId, {}, 'other-user', 'pw'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('deleteBoard', () => {
    it('형식이 잘못된 ID면 BadRequestException을 던진다', async () => {
      await expect(
        service.deleteBoard('invalid-id', 'user-1', 'pw'),
      ).rejects.toThrow(BadRequestException);
    });

    it('게시글이 없으면 NotFoundException을 던진다', async () => {
      repository.findOne.mockResolvedValue(null);
      await expect(
        service.deleteBoard(boardId, 'user-1', 'pw'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
